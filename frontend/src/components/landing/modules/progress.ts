import type { AutomationModule } from './types'

export function getActiveModulesCount(
	modules: readonly AutomationModule[],
) {
	return modules.filter(module => module.status === 'active').length
}

export function getModulesProgress(modules: readonly AutomationModule[]) {
	if (modules.length === 0) return 0
	return (getActiveModulesCount(modules) / modules.length) * 100
}
