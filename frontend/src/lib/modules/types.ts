import type { LucideIcon } from 'lucide-react'

export type ModuleId =
	| 'booking'
	| 'notifications'
	| 'ai-admin'
	| 'reviews'
	| 'payments'
	| 'calendar'

export type ModuleTreeParent = 'core' | ModuleId

export type ModuleDefinition = {
	id: ModuleId
	title: string
	category: string
	description: string
	features: readonly string[]
	icon: LucideIcon
	href?: string
}

export type ModuleConnection = {
	moduleId: ModuleId
	parentId: ModuleTreeParent
}
