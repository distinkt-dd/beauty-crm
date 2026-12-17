export type ModuleId = string

export type ModuleStatus = 'AVAILABLE' | 'IN_DEVELOPMENT'

export type ModuleTreeParent = 'core' | ModuleId

export type ModuleDefinition = {
	id: ModuleId
	title: string
	category: string
	description: string
	features: readonly string[]
	status: ModuleStatus
}

export type ModuleConnection = {
	moduleId: ModuleId
	parentId: ModuleTreeParent
}

export type SalonModuleConnection = {
	id: string
	salonId: string
	moduleId: ModuleId
	parentId: string | null
	connectedAt: string
	module: ModuleDefinition
}

export type CurrentSalonModules = {
	salonId: string
	modules: SalonModuleConnection[]
}
