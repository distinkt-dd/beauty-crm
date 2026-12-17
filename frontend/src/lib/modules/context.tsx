'use client'

import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
	type ReactNode,
} from 'react'

import { getModulesErrorMessage, modulesApi } from './api'
import { getModulesCatalog } from './server'
import type {
	CurrentSalonModules,
	ModuleConnection,
	ModuleDefinition,
	ModuleId,
	ModuleTreeParent,
	SalonModuleConnection,
} from './types'

type ModulesContextValue = {
	catalog: readonly ModuleDefinition[]
	connections: ModuleConnection[]
	hydrated: boolean
	error: string | null
	connectedCount: number
	isConnected: (moduleId: ModuleId) => boolean
	getModule: (moduleId: ModuleId) => ModuleDefinition | undefined
	connectModule: (
		moduleId: ModuleId,
		parentId?: ModuleTreeParent,
	) => Promise<void>
	disconnectModule: (moduleId: ModuleId) => Promise<void>
}

const ModulesContext = createContext<ModulesContextValue | null>(null)

function toModuleConnections(
	salonModules: SalonModuleConnection[],
): ModuleConnection[] {
	const moduleByConnectionId = new Map(
		salonModules.map(item => [item.id, item.moduleId]),
	)

	return salonModules.map(item => ({
		moduleId: item.moduleId,
		parentId: item.parentId
			? (moduleByConnectionId.get(item.parentId) ?? 'core')
			: 'core',
	}))
}

export function ModulesProvider({ children }: { children: ReactNode }) {
	const [catalog, setCatalog] = useState<ModuleDefinition[]>([])
	const [salonId, setSalonId] = useState<string | null>(null)
	const [connections, setConnections] = useState<ModuleConnection[]>([])
	const [hydrated, setHydrated] = useState(false)
	const [error, setError] = useState<string | null>(null)

	useEffect(() => {
		let cancelled = false

		async function loadModules() {
			try {
				const [loadedCatalog, salon] = await Promise.all([
					getModulesCatalog(),
					modulesApi.getCurrentSalon(),
				])

				if (cancelled) {
					return
				}

				applySalonState(loadedCatalog, salon)
				setError(null)
			} catch (loadError) {
				if (!cancelled) {
					setError(getModulesErrorMessage(loadError))
				}
			} finally {
				if (!cancelled) {
					setHydrated(true)
				}
			}
		}

		function applySalonState(
			loadedCatalog: ModuleDefinition[],
			salon: CurrentSalonModules,
		) {
			setCatalog(loadedCatalog)
			setSalonId(salon.salonId)
			setConnections(toModuleConnections(salon.modules))
		}

		void loadModules()

		return () => {
			cancelled = true
		}
	}, [])

	const connectModule = useCallback(
		async (moduleId: ModuleId, parentId: ModuleTreeParent = 'core') => {
			if (!salonId) {
				throw new Error('Салон ещё не загружен')
			}

			await modulesApi.connectModule(
				salonId,
				parentId === 'core'
					? { moduleId }
					: { moduleId, parentModuleId: parentId },
			)

			setConnections(current => {
				if (current.some(item => item.moduleId === moduleId)) {
					return current
				}
				const parentExists =
					parentId === 'core' ||
					current.some(item => item.moduleId === parentId)
				return [
					...current,
					{
						moduleId,
						parentId: parentExists ? parentId : 'core',
					},
				]
			})
		},
		[salonId],
	)

	const disconnectModule = useCallback(
		async (moduleId: ModuleId) => {
			if (!salonId) {
				throw new Error('Салон ещё не загружен')
			}

			await modulesApi.disconnectModule(salonId, moduleId)

			setConnections(current => {
				const target = current.find(item => item.moduleId === moduleId)
				if (!target) {
					return current
				}
				return current
					.filter(item => item.moduleId !== moduleId)
					.map(item =>
						item.parentId === moduleId
							? { ...item, parentId: target.parentId }
							: item,
					)
			})
		},
		[salonId],
	)

	const connectedIds = useMemo(
		() => new Set(connections.map(item => item.moduleId)),
		[connections],
	)

	const value = useMemo<ModulesContextValue>(
		() => ({
			catalog,
			connections,
			hydrated,
			error,
			connectedCount: connections.length,
			isConnected: moduleId => connectedIds.has(moduleId),
			getModule: moduleId => catalog.find(item => item.id === moduleId),
			connectModule,
			disconnectModule,
		}),
		[
			catalog,
			connectedIds,
			connectModule,
			connections,
			disconnectModule,
			error,
			hydrated,
		],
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
