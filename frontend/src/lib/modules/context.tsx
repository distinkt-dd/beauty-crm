'use client'

import {
	createContext,
	useCallback,
	useContext,
	useMemo,
	useSyncExternalStore,
	type ReactNode,
} from 'react'

import {
	createLocalStorageStore,
	useIsHydrated,
} from '@/lib/storage/local-storage-store'

import { isModuleId } from './catalog'
import type { ModuleConnection, ModuleId, ModuleTreeParent } from './types'

export const MODULE_CONNECTIONS_STORAGE_KEY =
	'beauty-crm:module-connections:v1'

type ModulesContextValue = {
	connections: ModuleConnection[]
	hydrated: boolean
	connectedCount: number
	isConnected: (moduleId: ModuleId) => boolean
	getParent: (moduleId: ModuleId) => ModuleTreeParent | null
	connectModule: (moduleId: ModuleId, parentId?: ModuleTreeParent) => void
	disconnectModule: (moduleId: ModuleId) => void
}

const ModulesContext = createContext<ModulesContextValue | null>(null)

function parseConnections(raw: string | null): ModuleConnection[] | null {
	if (!raw) {
		return null
	}

	try {
		const data: unknown = JSON.parse(raw)
		if (!Array.isArray(data)) {
			return null
		}

		const candidates: ModuleConnection[] = []
		const seen = new Set<ModuleId>()

		for (const item of data) {
			if (typeof item !== 'object' || item === null) {
				continue
			}
			const { moduleId, parentId } = item as {
				moduleId?: unknown
				parentId?: unknown
			}
			if (!isModuleId(moduleId) || seen.has(moduleId)) {
				continue
			}
			if (parentId !== 'core' && !isModuleId(parentId)) {
				continue
			}
			seen.add(moduleId)
			candidates.push({ moduleId, parentId })
		}

		const accepted = new Map<ModuleId, ModuleConnection>()
		const validParents = new Set<string>(['core'])
		let changed = true

		while (changed) {
			changed = false
			for (const candidate of candidates) {
				if (
					accepted.has(candidate.moduleId) ||
					!validParents.has(candidate.parentId)
				) {
					continue
				}
				accepted.set(candidate.moduleId, candidate)
				validParents.add(candidate.moduleId)
				changed = true
			}
		}

		return Array.from(accepted.values())
	} catch {
		return null
	}
}

const EMPTY_CONNECTIONS: ModuleConnection[] = []

const modulesStore = createLocalStorageStore<ModuleConnection[]>({
	key: MODULE_CONNECTIONS_STORAGE_KEY,
	parse: parseConnections,
	fallback: () => EMPTY_CONNECTIONS,
	serverSnapshot: EMPTY_CONNECTIONS,
})

export function ModulesProvider({ children }: { children: ReactNode }) {
	const connections = useSyncExternalStore(
		modulesStore.subscribe,
		modulesStore.getSnapshot,
		modulesStore.getServerSnapshot,
	)
	const hydrated = useIsHydrated()

	const connectModule = useCallback(
		(moduleId: ModuleId, parentId: ModuleTreeParent = 'core') => {
			const current = modulesStore.getSnapshot()
			if (current.some(item => item.moduleId === moduleId)) {
				return
			}
			const parentExists =
				parentId === 'core' ||
				current.some(item => item.moduleId === parentId)
			modulesStore.set([
				...current,
				{
					moduleId,
					parentId: parentExists ? parentId : 'core',
				},
			])
		},
		[],
	)

	const disconnectModule = useCallback((moduleId: ModuleId) => {
		const current = modulesStore.getSnapshot()
		const target = current.find(item => item.moduleId === moduleId)
		if (!target) {
			return
		}
		modulesStore.set(
			current
				.filter(item => item.moduleId !== moduleId)
				.map(item =>
					item.parentId === moduleId
						? { ...item, parentId: target.parentId }
						: item,
				),
		)
	}, [])

	const connectedIds = useMemo(
		() => new Set(connections.map(item => item.moduleId)),
		[connections],
	)

	const value = useMemo<ModulesContextValue>(
		() => ({
			connections,
			hydrated,
			connectedCount: connections.length,
			isConnected: moduleId => connectedIds.has(moduleId),
			getParent: moduleId =>
				connections.find(item => item.moduleId === moduleId)?.parentId ??
				null,
			connectModule,
			disconnectModule,
		}),
		[connections, connectedIds, connectModule, disconnectModule, hydrated],
	)

	return (
		<ModulesContext.Provider value={value}>
			{children}
		</ModulesContext.Provider>
	)
}

export function useModules(): ModulesContextValue {
	const context = useContext(ModulesContext)
	if (!context) {
		throw new Error('useModules must be used within ModulesProvider')
	}
	return context
}
