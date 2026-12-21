'use client'

import {
	useCallback,
	useSyncExternalStore,
	type Dispatch,
	type SetStateAction,
} from 'react'

type LocalStorageStoreOptions<T> = {
	key: string
	parse: (raw: string | null) => T | null
	fallback: () => T
	serverSnapshot: T
}

export type LocalStorageStore<T> = {
	subscribe: (listener: () => void) => () => void
	getSnapshot: () => T
	getServerSnapshot: () => T
	set: (value: T) => void
	clear: () => void
}

export function createLocalStorageStore<T>({
	key,
	parse,
	fallback,
	serverSnapshot,
}: LocalStorageStoreOptions<T>): LocalStorageStore<T> {
	let snapshot = serverSnapshot
	let loaded = false
	const listeners = new Set<() => void>()

	function write(value: T) {
		try {
			window.localStorage.setItem(key, JSON.stringify(value))
		} catch {
			// Storage can be unavailable in private mode; keep state in memory.
		}
	}

	function notify() {
		for (const listener of listeners) {
			listener()
		}
	}

	return {
		subscribe(listener) {
			listeners.add(listener)
			return () => {
				listeners.delete(listener)
			}
		},
		getSnapshot() {
			if (loaded) {
				return snapshot
			}

			let raw: string | null = null
			try {
				raw = window.localStorage.getItem(key)
			} catch {
				raw = null
			}

			const parsed = parse(raw)
			if (parsed !== null) {
				snapshot = parsed
			} else {
				snapshot = fallback()
				write(snapshot)
			}
			loaded = true
			return snapshot
		},
		getServerSnapshot() {
			return serverSnapshot
		},
		set(value) {
			snapshot = value
			loaded = true
			write(value)
			notify()
		},
		clear() {
			try {
				window.localStorage.removeItem(key)
			} catch {
				// Ignore storage access errors and reset the in-memory snapshot.
			}
			snapshot = fallback()
			loaded = true
			notify()
		},
	}
}

const mountedStores = new Map<string, LocalStorageStore<unknown>>()

function getOrCreateStore<T>(
	key: string,
	getFallback: () => T,
	parseValue?: (value: unknown) => T | null,
): LocalStorageStore<T> {
	const existing = mountedStores.get(key)
	if (existing) {
		return existing as LocalStorageStore<T>
	}

	const serverSnapshot = getFallback()
	const store = createLocalStorageStore<T>({
		key,
		parse: raw => {
			if (raw === null) {
				return null
			}
			try {
				const parsed: unknown = JSON.parse(raw)
				return parseValue ? parseValue(parsed) : (parsed as T)
			} catch {
				return null
			}
		},
		fallback: getFallback,
		serverSnapshot,
	})
	mountedStores.set(key, store as LocalStorageStore<unknown>)
	return store
}

export function buildStorageKey(
	...parts: Array<string | number | null | undefined>
): string {
	const normalized = parts
		.filter(
			(part): part is string | number =>
				part !== null && part !== undefined && String(part).length > 0,
		)
		.map(part => String(part))
	return `beauty-crm:${normalized.join(':')}`
}

export function parsePersistedRecord<
	T extends Record<string, string | number | boolean | null>,
>(value: unknown, defaults: T): T | null {
	if (!value || typeof value !== 'object' || Array.isArray(value)) {
		return null
	}
	const record = value as Record<string, unknown>
	const result = { ...defaults }
	for (const key of Object.keys(defaults) as Array<keyof T>) {
		const fallbackValue = defaults[key]
		const nextValue = record[String(key)]
		if (fallbackValue === null) {
			if (nextValue === null || typeof nextValue === 'string') {
				result[key] = nextValue as T[keyof T]
			}
			continue
		}
		if (typeof nextValue === typeof fallbackValue) {
			result[key] = nextValue as T[keyof T]
		}
	}
	return result
}

export function usePersistentState<T>(
	key: string,
	initialValue: T | (() => T),
	options?: {
		parse?: (value: unknown) => T | null
	},
): [T, Dispatch<SetStateAction<T>>, () => void] {
	const store = getOrCreateStore<T>(
		key,
		() =>
			typeof initialValue === 'function'
				? (initialValue as () => T)()
				: initialValue,
		options?.parse,
	)
	const value = useSyncExternalStore(
		store.subscribe,
		store.getSnapshot,
		store.getServerSnapshot,
	)
	const setValue = useCallback<Dispatch<SetStateAction<T>>>(
		next => {
			const current = store.getSnapshot()
			const resolved =
				typeof next === 'function'
					? (next as (previous: T) => T)(current)
					: next
			store.set(resolved)
		},
		[store],
	)
	const clearValue = useCallback(() => {
		store.clear()
		mountedStores.delete(key)
	}, [key, store])

	return [value, setValue, clearValue]
}

const emptySubscribe = () => () => {}

export function useIsHydrated(): boolean {
	return useSyncExternalStore(
		emptySubscribe,
		() => true,
		() => false,
	)
}
