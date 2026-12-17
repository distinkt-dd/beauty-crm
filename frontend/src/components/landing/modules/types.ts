export type ModuleStatus = 'active' | 'next' | 'planned'

export type AutomationModule = {
	id: string
	title: string
	description: string
	status: ModuleStatus
	statusLabel: string
}

export type ModulesSectionContent = {
	eyebrow: string
	titleBefore: string
	titleAccent: string
	titleAfter: string
	description: string
}
